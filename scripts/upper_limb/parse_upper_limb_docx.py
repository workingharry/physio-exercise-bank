import os
import glob
import re
import json
import zipfile
import xml.etree.ElementTree as ET

namespaces = {
    'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
}

def clean_text(text):
    if not text:
        return ''
    text = re.sub(r'\s+', ' ', text).strip()
    text = text.replace('$\\times$', 'x').replace('$\\ge$', '>=').replace('$\\le$', '<=')
    text = text.replace('$\\rightarrow$', '->').replace('$', '')
    return text

def slugify(text):
    text = re.sub(r'[\(\)\[\]\{\}\/\\,\.\:\;\#\$\%\^\&\*\+\=\~`\"\']', ' ', text)
    tokens = text.lower().split()
    return '-'.join(tokens[:7])

def determine_movement_types(training_type_str):
    tt = training_type_str.lower()
    res = []
    if 'isometric' in tt or 'iso' in tt:
        res.append('Isometric')
    if 'concentric' in tt or 'con' in tt or 'isotonic' in tt or 'hsr' in tt:
        res.append('Concentric')
    if 'eccentric' in tt or 'ecc' in tt:
        res.append('Eccentric')
    if 'plyometric' in tt or 'reactive' in tt or 'power' in tt or 'ssc' in tt:
        res.append('Plyometric')
    if 'mobility' in tt or 'mob' in tt or 'rom' in tt or 'stretch' in tt or 'glide' in tt or 'gliding' in tt or 'slider' in tt:
        res.append('Mobility')
    if 'proprioceptive' in tt or 'balance' in tt or 'perturbation' in tt or 'neuromuscular' in tt or 'nm' in tt or 'gmi' in tt or 'mirror' in tt:
        res.append('Proprioception')
    if 'stability' in tt or 'stabilization' in tt or 'stabilizing' in tt:
        res.append('Stability')
    if 'motor control' in tt or 'activation' in tt or 're-education' in tt or 'neuro' in tt:
        res.append('Motor Control')
    if not res:
        res.append('Concentric')
    return list(dict.fromkeys(res))

def determine_rehab_phases(stage_str):
    s = stage_str.lower()
    phases = []
    if any(k in s for k in ['acute', 'early', 'stage 1', 'phase 1', 'grade i', 'week 0', 'week 1', 'week 2', 'protective', 'gmi']):
        phases.append('Phase 1: 急性保護/神經肌肉活化')
    if any(k in s for k in ['subacute', 'sub-acute', 'intermediate', 'stage 2', 'phase 2', 'grade ii', 'mid stage', 'weeks 3', 'weeks 4', 'weeks 6']):
        phases.append('Phase 2: 次急性控制負荷')
    if any(k in s for k in ['late', 'strengthening', 'stage 3', 'phase 3', 'hypertrophy', 'hsr', 'remodeling']):
        phases.append('Phase 3: 後期肌力與肥大強化')
    if any(k in s for k in ['return', 'sport', 'plyometric', 'stage 4', 'phase 4', 'reactive', 'throw', 'overhead', 'work', 'occupational']):
        phases.append('Phase 4: 增強式與重返運動')
    if not phases:
        phases = ['Phase 2: 次急性控制負荷']
    return phases

def determine_kinetic_chain(tt_str, name_str='', desc_str=''):
    txt = (tt_str + ' ' + name_str + ' ' + desc_str).lower()
    if 'closed' in txt or 'ckc' in txt or 'wall push' in txt or 'quadruped' in txt or 'plank' in txt or 'push-up' in txt or 'weight-bearing' in txt:
        return '閉鎖鏈 (CKC)'
    elif 'open' in txt or 'okc' in txt or 'curl' in txt or 'raise' in txt or 'fly' in txt or 'press' in txt or 'glide' in txt:
        return '開放鏈 (OKC)'
    return '開放鏈 (OKC)'

def determine_planes(name, desc):
    txt = (name + ' ' + desc).lower()
    planes = []
    if any(k in txt for k in ['flexion', 'extension', 'sagittal', 'curl', 'press', 'dip', 'hook']):
        planes.append('矢狀面 (Sagittal)')
    if any(k in txt for k in ['abduction', 'adduction', 'frontal', 'coronal', 'lateral', 'scaption', 'radial deviation', 'ulnar deviation']):
        planes.append('額狀面 (Frontal)')
    if any(k in txt for k in ['rotation', 'internal', 'external', 'transverse', 'pronation', 'supination', 'pivot', 'twist', 'circumduction']):
        planes.append('水平面 (Transverse)')
    if any(k in txt for k in ['dart', 'multi-planar', 'diagonal', 'pfn', 'd1', 'd2', 'functional']):
        if '多平面 (Multi-planar)' not in planes:
            planes.append('多平面 (Multi-planar)')
    if len(planes) > 1 and '多平面 (Multi-planar)' not in planes:
        planes.append('多平面 (Multi-planar)')
    if not planes:
        planes = ['矢狀面 (Sagittal)']
    return planes

def determine_equipment(name, instructions, desc):
    txt = (name + ' ' + instructions + ' ' + desc).lower()
    eq = []
    if 'band' in txt or 'tubing' in txt or 'elastic' in txt:
        eq.append('彈力帶 (Resistance Band)')
    if 'dumbbell' in txt or 'hand weight' in txt:
        eq.append('啞鈴 (Dumbbell)')
    if 'kettlebell' in txt:
        eq.append('壺鈴 (Kettlebell)')
    if 'putty' in txt or 'clay' in txt:
        eq.append('治療黏土 (Therapy Putty)')
    if 'towel' in txt or 'cloth' in txt:
        eq.append('毛巾/滑行布 (Towel/Slider)')
    if 'splint' in txt or 'brace' in txt or 'tape' in txt or 'strapping' in txt:
        eq.append('副木/護木/貼紮 (Splint/Brace/Tape)')
    if 'mirror' in txt:
        eq.append('鏡像治療箱 (Mirror Box)')
    if 'ball' in txt or 'foam' in txt or 'roller' in txt:
        eq.append('按摩球/滾筒 (Ball/Foam Roller)')
    if 'wall' in txt:
        eq.append('牆面 (Wall)')
    if 'stick' in txt or 'wand' in txt or 'dowel' in txt or 'rod' in txt:
        eq.append('體操棒/木杖 (Wand/Dowel)')
    if not eq:
        eq.append('徒手 (Bodyweight)')
    return eq

def determine_difficulty(phases, movement_types):
    if 'Phase 4: 增強式與重返運動' in phases or 'Plyometric' in movement_types:
        return 'Advanced (進階)'
    elif 'Phase 3: 後期肌力與肥大強化' in phases or 'Eccentric' in movement_types:
        return 'Intermediate (中階)'
    return 'Beginner (初階)'

def parse_steps_sequential(instruction_str):
    if not instruction_str:
        return [{'stepNumber': 1, 'title': '步驟 1', 'instruction': '依臨床指示與物理治療師指導進行操作。', 'keyPoint': ''}]
    
    text = clean_text(instruction_str)
    
    pattern = re.compile(r'(?:^|[\.\;\!\?]\s*)(?:(?:Step|Part|Phase|Stage)?\s*(\d+)[\)\.\:])\s*', re.IGNORECASE)
    matches = list(pattern.finditer(text))
    valid_steps = []
    expected_num = 1
    for m in matches:
        num = int(m.group(1))
        if num == expected_num:
            valid_steps.append((num, m.start(0), m.end(0)))
            expected_num += 1
            
    if not valid_steps or len(valid_steps) == 1:
        alt_pattern = re.compile(r'(?:^|\s)(?:(?:Step|Part|Phase)?\s*(\d+)[\)\.\:])\s*', re.IGNORECASE)
        alt_matches = list(alt_pattern.finditer(text))
        alt_valid = []
        exp = 1
        for m in alt_matches:
            num = int(m.group(1))
            if num == exp:
                alt_valid.append((num, m.start(0), m.end(0)))
                exp += 1
        if len(alt_valid) > len(valid_steps):
            valid_steps = alt_valid

    if not valid_steps:
        sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if len(s.strip()) > 8]
        if len(sentences) > 1:
            return [{'stepNumber': idx+1, 'title': f'步驟 {idx+1}', 'instruction': s, 'keyPoint': ''} for idx, s in enumerate(sentences)]
        return [{'stepNumber': 1, 'title': '步驟 1', 'instruction': text, 'keyPoint': ''}]
    
    steps = []
    for i in range(len(valid_steps)):
        num, start, end = valid_steps[i]
        next_start = valid_steps[i+1][1] if i + 1 < len(valid_steps) else len(text)
        step_content = text[end:next_start].strip()
        step_content = re.sub(r'^[,\.\;\:\-\s]+', '', step_content).strip()
        
        key_point = ''
        sc_low = step_content.lower()
        if 'avoid' in sc_low or 'not' in sc_low or 'never' in sc_low or 'do not' in sc_low:
            key_point = '注意避免代償動作'
        elif 'hold' in sc_low or 'freeze' in sc_low or 'static' in sc_low:
            key_point = '維持頂峰等長收縮'
        elif 'slow' in sc_low or 'eccentric' in sc_low:
            key_point = '離心控制慢速下放'
        elif 'align' in sc_low or 'neutral' in sc_low or 'straight' in sc_low:
            key_point = '維持肢體中立對齊'
        elif 'glide' in sc_low or 'slide' in sc_low:
            key_point = '順暢滑動無痛控制'
            
        steps.append({
            'stepNumber': num,
            'title': f'步驟 {num}',
            'instruction': step_content,
            'keyPoint': key_point
        })
    return steps

def extract_starting_position(instructions, steps):
    if steps and len(steps) > 0:
        first = steps[0]['instruction']
        if any(w in first.lower() for w in ['stand', 'sit', 'lie', 'quadruped', 'kneel', 'place', 'rest', 'hold', 'wear', 'begin']):
            return first
    if instructions:
        return instructions.split('.')[0]
    return '採標準臨床起始站姿或坐姿。'

def parse_docx_file(docx_path, sub_region, prefix):
    with zipfile.ZipFile(docx_path) as z:
        xml_rels = z.read('word/_rels/document.xml.rels') if 'word/_rels/document.xml.rels' in z.namelist() else b''
        hyperlinks = {}
        if xml_rels:
            tree_rels = ET.fromstring(xml_rels)
            for rel in tree_rels:
                if rel.attrib.get('Type', '').endswith('hyperlink'):
                    hyperlinks[rel.attrib.get('Id')] = rel.attrib.get('Target')
        
        tree_doc = ET.fromstring(z.read('word/document.xml'))
        tbls = tree_doc.findall('.//w:tbl', namespaces)
        body = tree_doc.find('w:body', namespaces)

        overview_items = []
        if len(tbls) > 0:
            tbl0 = tbls[0]
            for tr in tbl0.findall('.//w:tr', namespaces):
                cells = []
                for tc in tr.findall('.//w:tc', namespaces):
                    txt = ' '.join([''.join([t.text for t in p.iterfind('.//w:t', namespaces) if t.text]).strip() for p in tc.findall('.//w:p', namespaces)]).strip()
                    cells.append(clean_text(txt))
                if cells and len(cells) >= 2:
                    c0 = cells[0].strip()
                    num_match = re.match(r'^(?:Exercise\s*)?(\d+)[\.\:]?', c0, re.IGNORECASE)
                    if num_match:
                        num = int(num_match.group(1))
                        name = cells[1].strip()
                        if not name and len(cells) > 2:
                            name = cells[2].strip()
                        ttype = cells[2].strip() if len(cells) > 2 else ''
                        muscles = cells[3].strip() if len(cells) > 3 else ''
                        overview_items.append({
                            'num': num,
                            'name': name,
                            'training_type': ttype,
                            'target_muscles': muscles
                        })
                    elif c0.lower() not in ['#', 'exercise', 'field', 'parameter'] and len(cells) >= 2:
                        name_match = re.match(r'^(?:Exercise\s*)?(\d+)[\.\:]?\s*(.*)', c0, re.IGNORECASE)
                        if name_match:
                            num = int(name_match.group(1))
                            name = name_match.group(2).strip() or cells[1].strip()
                            ttype = cells[1].strip() if len(cells) > 1 else ''
                            muscles = cells[2].strip() if len(cells) > 2 else ''
                            overview_items.append({
                                'num': num,
                                'name': name,
                                'training_type': ttype,
                                'target_muscles': muscles
                            })

        exercises = []
        topic_title = os.path.basename(docx_path).replace('Exercise Bank.docx', '').replace('.docx', '').strip()

        # Layout A: >= 9 tables
        if len(tbls) >= 9:
            detail_tables = tbls[1:9]
            for idx, tbl in enumerate(detail_tables):
                fields = {}
                video_url = ''
                for tr in tbl.findall('.//w:tr', namespaces):
                    cells = []
                    for tc in tr.findall('.//w:tc', namespaces):
                        for hl in tc.iterfind('.//w:hyperlink', namespaces):
                            rid = hl.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
                            if rid in hyperlinks:
                                u = hyperlinks[rid]
                                if 'youtube' in u or 'youtu.be' in u or 'vimeo' in u:
                                    video_url = u
                        txt = ' '.join([''.join([t.text for t in p.iterfind('.//w:t', namespaces) if t.text]).strip() for p in tc.findall('.//w:p', namespaces)]).strip()
                        cells.append(clean_text(txt))
                    if len(cells) >= 2:
                        k = cells[0].lower().strip()
                        v = cells[1].strip()
                        if k not in ['field', 'parameter']:
                            fields[k] = v
                
                ov_name = overview_items[idx]['name'] if idx < len(overview_items) else ''
                ov_type = overview_items[idx]['training_type'] if idx < len(overview_items) else ''
                ov_muscles = overview_items[idx]['target_muscles'] if idx < len(overview_items) else ''

                name = ov_name or fields.get('exercise', fields.get('name', f'{topic_title} - Exercise {idx+1}'))
                name = re.sub(r'^(?:Exercise\s*)?\d+[\.\:]\s*', '', name).strip()
                ttype = fields.get('strength / training type', fields.get('category / type', ov_type))
                muscles = fields.get('target muscles', fields.get('target structures', ov_muscles))
                instructions = fields.get('instructions', '')
                description = fields.get('description', '')
                dosage = fields.get('dosage (fitt)', fields.get('dosage', '3 組 x 10-12 次'))
                progression = fields.get('progression', '依臨床負荷耐受度漸進增加阻力')
                regression = fields.get('regression', '退回雙側支撐或減輕關節活動範圍')
                precautions = fields.get('precautions / common errors', fields.get('precautions / common compensations', ''))
                suitable = fields.get('suitable injury & rehab stage', topic_title)
                video_title = fields.get('video demonstration', '')
                ref_images = fields.get('reference image (search keywords)', fields.get('reference image keywords', ''))

                exercises.append({
                    'index': idx + 1,
                    'name': name,
                    'ttype': ttype,
                    'muscles': muscles,
                    'instructions': instructions,
                    'description': description,
                    'dosage': dosage,
                    'progression': progression,
                    'regression': regression,
                    'precautions': precautions,
                    'suitable': suitable,
                    'video_title': video_title,
                    'video_url': video_url,
                    'ref_images': ref_images
                })
        else:
            # Layout B: Paragraph-based layout
            in_body_paras = []
            for child in list(body):
                if child.tag.endswith('p'):
                    v_url = ''
                    for hl in child.iterfind('.//w:hyperlink', namespaces):
                        rid = hl.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
                        if rid in hyperlinks:
                            u = hyperlinks[rid]
                            if 'youtube' in u or 'youtu.be' in u:
                                v_url = u
                    t = ''.join([node.text for node in child.iterfind('.//w:t', namespaces) if node.text]).strip()
                    if t:
                        in_body_paras.append((clean_text(t), v_url))

            ex_chunks = []
            current_chunk = []
            current_v_url = ''
            for txt, v_url in in_body_paras:
                if re.match(r'^Exercise\s+\d+\s*:', txt, re.IGNORECASE):
                    if current_chunk:
                        ex_chunks.append((current_chunk, current_v_url))
                    current_chunk = [txt]
                    current_v_url = v_url or ''
                elif current_chunk:
                    current_chunk.append(txt)
                    if v_url and not current_v_url:
                        current_v_url = v_url
            if current_chunk:
                ex_chunks.append((current_chunk, current_v_url))

            for idx, (chunk, v_url) in enumerate(ex_chunks[:8]):
                header = chunk[0]
                name_clean = re.sub(r'^Exercise\s+\d+\s*:\s*', '', header).strip()
                fields = {}
                for line in chunk[1:]:
                    m = re.match(r'^([^:]+):\s*(.*)', line)
                    if m:
                        k = m.group(1).lower().strip()
                        v = m.group(2).strip()
                        fields[k] = v
                
                ov_name = overview_items[idx]['name'] if idx < len(overview_items) else ''
                ov_type = overview_items[idx]['training_type'] if idx < len(overview_items) else ''
                ov_muscles = overview_items[idx]['target_muscles'] if idx < len(overview_items) else ''

                name = name_clean or ov_name or f'{topic_title} - Exercise {idx+1}'
                name = re.sub(r'^(?:Exercise\s*)?\d+[\.\:]\s*', '', name).strip()
                ttype = fields.get('strength / training type', fields.get('category / type', ov_type))
                muscles = fields.get('target muscles', fields.get('target structures', ov_muscles))
                instructions = fields.get('instructions', '')
                description = fields.get('description', '')
                dosage = fields.get('dosage (fitt)', fields.get('dosage', '3 組 x 10-12 次'))
                progression = fields.get('progression', '依臨床負荷耐受度漸進增加阻力')
                regression = fields.get('regression', '退回雙側支撐或減輕關節活動範圍')
                precautions = fields.get('precautions / common errors', fields.get('precautions / common compensations', ''))
                suitable = fields.get('suitable injury & rehab stage', topic_title)
                video_title = fields.get('video demonstration', '')
                ref_images = fields.get('reference image (search keywords)', fields.get('reference image keywords', ''))

                exercises.append({
                    'index': idx + 1,
                    'name': name,
                    'ttype': ttype,
                    'muscles': muscles,
                    'instructions': instructions,
                    'description': description,
                    'dosage': dosage,
                    'progression': progression,
                    'regression': regression,
                    'precautions': precautions,
                    'suitable': suitable,
                    'video_title': video_title,
                    'video_url': v_url,
                    'ref_images': ref_images
                })

        return topic_title, exercises
