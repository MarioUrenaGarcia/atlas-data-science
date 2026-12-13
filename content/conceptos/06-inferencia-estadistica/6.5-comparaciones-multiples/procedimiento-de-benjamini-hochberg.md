---
id: procedimiento-de-benjamini-hochberg
titulo: Procedimiento de Benjamini-Hochberg
titulo_en: Benjamini-Hochberg procedure
alias:
  - BH
  - procedimiento BH
  - método de Benjamini-Hochberg
modulo: 6
submodulo: '6.5'
orden: 8
nivel: intermedio
prerrequisitos:
  - tasa-de-falsos-descubrimientos
  - valor-p
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FDR
  - procedimiento secuencial
resumen: >
  Ordena los valores p y rechaza las k hipótesis más significativas, donde k es el mayor rango con
  p_(k) <= k alfa/m. Controla la tasa de falsos descubrimientos al nivel alfa bajo independencia.
formula: 'k = \max\Big\{ i : p_{(i)} \le \frac{i}{m}\,\alpha \Big\}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: ordenados
    pruebas: 20
    nulas: 0.6
    efecto: 3
    procedimiento: benjamini-hochberg
referencias:
  - clave: hastie-esl
  - clave: wasserman
  - clave: murphy
publicado: true
---

## Intuición

Si todas las nulas fueran verdaderas, los valores p serían uniformes y, ordenados, se alinearían cerca de la recta $i/m$: el $i$-ésimo menor valdría alrededor de $i/m$. Los efectos reales producen valores p mucho más pequeños, que quedan por debajo de esa recta. Benjamini-Hochberg traza una recta más baja, $i\alpha/m$, y declara descubrimientos todos los puntos hasta el último que queda por debajo de ella.

La recta sube con el rango: el primer valor p se compara con $\alpha/m$, como en Bonferroni, pero el décimo se compara con $10\alpha/m$. Cuantos más valores p pequeños hay, más generoso se vuelve el umbral, porque una lista larga de hallazgos tolera algunos falsos sin que su proporción crezca.

## Definición

:::definicion[Procedimiento de Benjamini-Hochberg]
Con los valores p ordenados $p_{(1)} \le \dots \le p_{(m)}$, sea
$$
k = \max\Big\{ i : p_{(i)} \le \frac{i}{m}\,\alpha \Big\}.
$$
Se rechazan $H_{(1)}, \dots, H_{(k)}$; si ningún $i$ cumple la condición, no se rechaza nada. El valor p ajustado es $\tilde{p}_{(i)} = \min_{j \ge i}\min\big(1,\ \tfrac{m}{j}\,p_{(j)}\big)$.
:::

:::teorema[Control de la FDR]
Si los valores p de las nulas verdaderas son independientes entre sí y de los de las nulas falsas, o tienen dependencia positiva de tipo PRDS,
$$
\text{FDR} \le \frac{m_0}{m}\,\alpha \le \alpha,
$$
con igualdad en la primera desigualdad bajo independencia y estadísticos continuos.
:::

:::nota[Qué significa cada símbolo]
- $p_{(i)}$: $i$-ésimo valor p más pequeño; $H_{(i)}$: su hipótesis; $m$: número de pruebas; $\alpha$: FDR deseada.
- $k$: mayor rango que queda bajo la recta $i\alpha/m$; $\tilde{p}_{(i)}$: valor p ajustado; $j$: rangos desde $i$.
- $m_0$: número de nulas verdaderas; $\text{FDR}$: tasa de falsos descubrimientos.
:::

## Cómo usar la visualización

Valores p ordenados de 20 pruebas, 8 con efecto real (verdes). La recta resaltada es $i\alpha/m$; la recta horizontal discontinua es la de Bonferroni y la curva, la de Holm. Al terminar, los puntos con borde rojo son los descubrimientos de Benjamini-Hochberg.

Experimentos sugeridos:

1. Comparar las lecturas: Benjamini-Hochberg rechaza más que Holm y que Bonferroni.
2. Subir el nivel a 0.10: la recta se inclina más y aparecen nuevos descubrimientos, quizá alguno falso.
3. Poner la proporción de nulas en 1: casi nunca hay puntos bajo la recta.

## Ejemplo

Diez genes comparados entre tejido sano y tumoral. Valores p ordenados: 0.001, 0.008, 0.012, 0.025, 0.041, 0.060, 0.074, 0.205, 0.512 y 0.874; $\alpha = 0.05$.

1. Umbrales $i\alpha/m = 0.005\,i$: 0.005, 0.010, 0.015, 0.020, 0.025, ...
2. Se cumplen $0.001 \le 0.005$, $0.008 \le 0.010$ y $0.012 \le 0.015$; desde $i = 4$ ninguno ($0.025 > 0.020$, $0.041 > 0.025$, ...).
3. $k = 3$: se declaran tres genes. Bonferroni, con umbral 0.005, solo declara uno.
4. Valores p ajustados: 0.01, 0.04, 0.04, 0.0625, 0.082, 0.10, 0.106, 0.256, 0.569 y 0.874.

:::figura[Una familia con más efectos reales: la recta de Benjamini-Hochberg deja pasar muchos más puntos que Bonferroni y Holm.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 30
nulas: 0.5
efecto: 2.5
procedimiento: benjamini-hochberg
```
:::

## Propiedades

- **Procedimiento de subida:** se busca el mayor rango bajo la recta, aunque haya puntos intermedios por encima.
- **Controla la FDR, no la FWER:** con efectos reales, la probabilidad de algún falso positivo puede superar $\alpha$.
- **Sin efectos reales controla también la FWER:** si todas las nulas son verdaderas, FDR y FWER coinciden.
- **Es adaptativo a la señal:** cuantos más efectos reales, más alto el umbral efectivo.

:::figura[Familias de 50 pruebas con BH: la FDR estimada ronda 0.04, mientras la FWER es mucho mayor.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 0.8
efecto: 3
procedimiento: benjamini-hochberg
semilla: 9
```
:::

## Errores comunes

- **Detenerse en el primer punto que queda sobre la recta.** Eso sería un procedimiento de bajada; BH toma el mayor rango que cumple.
- **Decir que cada descubrimiento tiene probabilidad $\alpha$ de ser falso.** La garantía es sobre la proporción esperada en la lista.
- **Aplicarlo con dependencia negativa fuerte.** Ahí se usa Benjamini-Yekutieli.

:::figura[Valores p de 1000 pruebas: los descubrimientos de BH son los de la barra izquierda del histograma, donde se concentran los efectos reales.]{componente="MultipleTestingGrid"}
```yaml
modo: qvalores
pruebas: 1000
nulas: 0.9
efecto: 3
```
:::

## Conexiones

Controla la [[tasa-de-falsos-descubrimientos]] y comparte la estructura de subida del [[procedimiento-de-hochberg]]. Su versión válida con cualquier dependencia es el [[procedimiento-de-benjamini-yekutieli]], y los [[valores-q]] lo hacen adaptativo a la proporción de nulas.

## Formulario

:::formula[Regla de Benjamini-Hochberg]
$$
k = \max\Big\{ i : p_{(i)} \le \frac{i}{m}\,\alpha \Big\}
$$

- $k$: número de descubrimientos; $p_{(i)}$: $i$-ésimo valor p más pequeño; $m$: número de pruebas; $\alpha$: FDR deseada; $i$: rango.
:::

:::formula[Valor p ajustado de BH]
$$
\tilde{p}_{(i)} = \min_{j \ge i}\,\min\Big(1,\ \frac{m}{j}\,p_{(j)}\Big)
$$

- $\tilde{p}_{(i)}$: valor p ajustado del rango $i$; $p_{(j)}$: valores p ordenados; $m$: número de pruebas; $j$: rangos desde $i$.
:::

:::formula[Garantía bajo independencia]
$$
\text{FDR} \le \frac{m_0}{m}\,\alpha
$$

- $\text{FDR}$: tasa de falsos descubrimientos; $m_0$: número de nulas verdaderas; $m$: número de pruebas; $\alpha$: nivel.
:::
