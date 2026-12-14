---
id: procedimiento-de-hochberg
titulo: Procedimiento de Hochberg
titulo_en: Hochberg procedure
alias:
  - método de Hochberg
  - procedimiento de subida de Hochberg
modulo: 6
submodulo: '6.5'
orden: 6
nivel: intermedio
prerrequisitos:
  - procedimiento-de-holm
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FWER
  - procedimiento secuencial
resumen: >
  Usa los mismos umbrales que Holm, alfa/(m - i + 1), pero recorre los valores p desde el mayor: rechaza
  todas las hipótesis hasta el mayor rango que pasa su umbral. Es más potente que Holm bajo independencia.
formula: 'k = \max\Big\{ i : p_{(i)} \le \frac{\alpha}{m - i + 1} \Big\}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: ordenados
    pruebas: 20
    nulas: 0.4
    efecto: 2.5
    procedimiento: hochberg
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Holm baja desde el valor p más pequeño y se detiene en el primer tropiezo. Hochberg sube desde el más grande: si el valor p mayor ya está por debajo de $\alpha$, todas las hipótesis se rechazan; si no, revisa el segundo mayor contra $\alpha/2$, el tercero contra $\alpha/3$, y en cuanto uno pasa su umbral rechaza ese y todos los menores.

Con los mismos umbrales, recorrerlos al revés nunca rechaza menos que Holm y a veces rechaza mucho más. El caso extremo es una familia en la que todos los valores p son moderadamente pequeños: Holm se detiene en el primero y Hochberg los rechaza todos. El precio es una condición de dependencia: Hochberg controla la FWER bajo independencia o dependencia positiva, no con cualquier dependencia.

## Definición

:::definicion[Procedimiento de Hochberg]
Con los valores p ordenados $p_{(1)} \le \dots \le p_{(m)}$, sea
$$
k = \max\Big\{ i : p_{(i)} \le \frac{\alpha}{m - i + 1} \Big\}.
$$
Se rechazan $H_{(1)}, \dots, H_{(k)}$; si ningún $i$ cumple la condición, no se rechaza ninguna. El valor p ajustado es $\tilde{p}_{(i)} = \min_{j \ge i}\min\big(1,\ (m - j + 1)\,p_{(j)}\big)$.
:::

:::teorema[Control de la FWER]
Si los estadísticos de las nulas verdaderas son independientes o tienen dependencia positiva de tipo PRDS, el procedimiento de Hochberg controla la FWER al nivel $\alpha$. Su justificación es la desigualdad de Simes.
:::

:::nota[Qué significa cada símbolo]
- $p_{(i)}$: $i$-ésimo valor p más pequeño; $H_{(i)}$: su hipótesis; $m$: número de pruebas; $\alpha$: FWER deseada.
- $k$: mayor rango que pasa su umbral; $\tilde{p}_{(i)}$: valor p ajustado; $j$: rangos desde $i$ en adelante.
- PRDS: dependencia positiva de regresión sobre el subconjunto de nulas verdaderas.
:::

## Cómo usar la visualización

Valores p ordenados de una familia con 60 % de efectos reales. La curva resaltada, $\alpha/(m - i + 1)$, es la misma de Holm. Al terminar, Hochberg rechaza hasta el mayor punto que queda bajo la curva.

Experimentos sugeridos:

1. Buscar un punto bajo la curva que esté después de uno por encima: si existe, Hochberg lo rechaza y Holm no. Con la semilla inicial no hay ninguno y ambos rechazan 3.
2. Comparar las lecturas de Holm y Hochberg: Hochberg nunca rechaza menos.
3. Bajar el efecto a 1.5: los valores p de los efectos reales quedan cerca de los umbrales y aparecen las diferencias entre ambos.

## Ejemplo

Tres fondos de inversión se comparan con su índice de referencia. Valores p: 0.040, 0.045 y 0.048; $\alpha = 0.05$.

1. Hochberg empieza por el mayor: $p_{(3)} = 0.048 \le 0.05/1$. Se rechazan las tres hipótesis.
2. Holm empieza por el menor: $p_{(1)} = 0.040 > 0.05/3 = 0.0167$. No rechaza ninguna.
3. Valores p ajustados de Hochberg: los tres valen 0.048; los de Holm, 0.12.
4. Bonferroni, con umbral 0.0167, tampoco rechaza ninguna.

:::figura[Una familia con efectos moderados: Hochberg rechaza hasta el último punto bajo la curva; aquí coincide con Holm en 5 rechazos, lo habitual salvo cuando hay puntos justo encima de la curva.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 12
nulas: 0.25
efecto: 2
procedimiento: hochberg
semilla: 5
```
:::

## Propiedades

- **Domina a Holm** con los mismos umbrales: todo lo que rechaza Holm lo rechaza Hochberg.
- **Procedimiento de subida (step-up),** a diferencia de Holm, que es de bajada.
- **Requiere independencia o dependencia positiva.** Con dependencia negativa arbitraria puede exceder $\alpha$.
- **Lo mejora el procedimiento de Hommel,** también basado en Simes, a cambio de un cálculo más complicado.

:::figura[Familias de 20 pruebas independientes con Hochberg: la FWER queda bajo 0.05.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 0.5
efecto: 3
procedimiento: hochberg
```
:::

## Errores comunes

- **Recorrer los valores p desde el menor.** Eso es Holm; Hochberg empieza por el mayor.
- **Usarlo con pruebas de dependencia desconocida o negativa.** Ahí conviene Holm, que no requiere supuestos.
- **Confundirlo con Benjamini-Hochberg.** Ambos son de subida, pero Benjamini-Hochberg usa $i\alpha/m$ y controla la FDR, no la FWER.

:::figura[Con pocos efectos reales Hochberg y Holm suelen coincidir: los valores p de las nulas quedan lejos de los umbrales.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 20
nulas: 0.9
efecto: 3.5
procedimiento: hochberg
```
:::

## Conexiones

Invierte el sentido del [[procedimiento-de-holm]] con los mismos umbrales y controla la [[tasa-de-error-por-familia]] bajo [[independencia-de-eventos]]. Su estructura de subida es la del [[procedimiento-de-benjamini-hochberg]].

## Formulario

:::formula[Regla de Hochberg]
$$
k = \max\Big\{ i : p_{(i)} \le \frac{\alpha}{m - i + 1} \Big\}
$$

- $k$: mayor rango que pasa su umbral; se rechazan los rangos 1 a $k$; $p_{(i)}$: $i$-ésimo valor p más pequeño; $\alpha$: FWER deseada; $m$: número de pruebas.
:::

:::formula[Valor p ajustado de Hochberg]
$$
\tilde{p}_{(i)} = \min_{j \ge i}\,\min\big(1,\ (m - j + 1)\,p_{(j)}\big)
$$

- $\tilde{p}_{(i)}$: valor p ajustado del rango $i$; $p_{(j)}$: valores p ordenados; $m$: número de pruebas; $j$: rangos desde $i$.
:::
