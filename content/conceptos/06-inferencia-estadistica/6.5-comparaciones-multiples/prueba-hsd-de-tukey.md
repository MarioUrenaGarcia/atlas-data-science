---
id: prueba-hsd-de-tukey
titulo: Prueba HSD de Tukey
titulo_en: Tukey's honestly significant difference test
alias:
  - HSD de Tukey
  - método de Tukey
  - Tukey-Kramer
  - diferencia honestamente significativa
modulo: 6
submodulo: '6.5'
orden: 11
nivel: intermedio
prerrequisitos:
  - tasa-de-error-por-familia
  - prueba-t-de-dos-muestras
  - diseno-completamente-aleatorizado
etiquetas:
  - inferencia
  - comparaciones múltiples
  - comparaciones por pares
  - rango studentizado
resumen: >
  Compara todos los pares de medias de k grupos usando la distribución del rango studentizado. Sus
  intervalos cubren a la vez todas las diferencias con probabilidad 1 - alfa, con menor ancho que Bonferroni.
formula: '|\bar{x}_i - \bar{x}_j| > q_{\alpha;\,k,\,\nu}\,\frac{s}{\sqrt{n}}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: simultaneos
    grupos: 4
    n: 10
    diferencia: 0
    metodo: tukey
referencias:
  - clave: montgomery-doe
  - clave: casella-berger
publicado: true
---

## Intuición

Después de un análisis de varianza que indica que no todas las medias de $k$ grupos son iguales, la pregunta natural es cuáles difieren. Con 4 grupos hay 6 pares; con 7, hay 21. Comparar cada par con una prueba $t$ al 5 % infla la tasa de error por familia, y Bonferroni la controla pero con intervalos más anchos de lo necesario, porque ignora que las 6 comparaciones comparten medias.

Tukey resuelve el problema con una sola pregunta: ¿qué tan grande suele ser la diferencia entre la mayor y la menor de $k$ medias cuando todas son iguales? Esa diferencia, dividida entre el error estándar, es el **rango studentizado**. Si se toma su cuantil 95 % como umbral, ningún par supera el umbral en 95 % de los experimentos, porque ningún par puede diferir más que el máximo y el mínimo.

## Definición

:::definicion[Prueba HSD de Tukey]
Con $k$ grupos de $n$ observaciones, medias $\bar{x}_1, \dots, \bar{x}_k$ y varianza combinada $s^2$ con $\nu = k(n - 1)$ grados de libertad, la diferencia entre los grupos $i$ y $j$ es significativa si
$$
|\bar{x}_i - \bar{x}_j| > \text{HSD} = q_{\alpha;\,k,\,\nu}\,\frac{s}{\sqrt{n}},
$$
y los intervalos simultáneos son $\bar{x}_i - \bar{x}_j \pm q_{\alpha;\,k,\,\nu}\,s/\sqrt{n}$, donde $q_{\alpha;\,k,\,\nu}$ es el cuantil superior $\alpha$ del rango studentizado
$$
Q = \frac{\max_i \bar{X}_i - \min_i \bar{X}_i}{S/\sqrt{n}}\quad \text{cuando las } k \text{ medias son iguales}.
$$
:::

Con tamaños distintos se usa la versión de Tukey-Kramer: $q_{\alpha;\,k,\,\nu}\,s\sqrt{\tfrac{1}{2}(1/n_i + 1/n_j)}$. Supone normalidad y varianzas iguales.

:::nota[Qué significa cada símbolo]
- $k$: número de grupos; $n$: observaciones por grupo; $n_i$: tamaño del grupo $i$; $\bar{x}_i$: media del grupo $i$.
- $s$: desviación combinada; $\nu = k(n - 1)$: sus grados de libertad; $\alpha$: FWER deseada.
- $q_{\alpha;\,k,\,\nu}$: cuantil del rango studentizado; $Q$: rango studentizado; $\bar{X}_i$: medias aleatorias; $S$: desviación combinada aleatoria; $\text{HSD}$: diferencia mínima significativa.
:::

## Cómo usar la visualización

Experimentos repetidos con 4 grupos de 10 datos de igual media. A la izquierda, las medias verdaderas (rayas) y las observadas (puntos) del último experimento; a la derecha, los 6 intervalos de Tukey para las diferencias, con la diferencia verdadera marcada. Las lecturas acumulan en cuántos experimentos los 6 intervalos cubrieron a la vez.

Experimentos sugeridos:

1. Reproducir: la cobertura simultánea se acerca al 95 %.
2. Cambiar a "Intervalos t sin ajuste": cada intervalo es más angosto y la cobertura simultánea baja a cerca de 80 %.
3. Cambiar a Bonferroni: valor crítico 2.79 frente a 2.69 de Tukey; los intervalos son algo más anchos y cubren de más.

## Ejemplo

Tiempo de secado, en minutos, de 4 pinturas, con 10 paneles cada una: medias 41.2, 44.5, 45.1 y 48.9; $s = 3.0$ con $\nu = 36$.

1. Cuantil del rango studentizado: $q_{0.05;\,4,\,36} = 3.809$.
2. $\text{HSD} = 3.809 \times 3.0/\sqrt{10} = 3.61$ minutos.
3. Diferencias: 3.3, 3.9, 7.7, 0.6, 4.4 y 3.8. Superan 3.61 cuatro de ellas; las pinturas 1 y 2, y las 2 y 3, no se distinguen.
4. Con pruebas $t$ sin ajuste el umbral sería $2.028 \times 3.0\sqrt{2/10} = 2.72$ y también la diferencia de 3.3 parecería significativa.

:::figura[Cuatro pinturas con tiempos de secado distintos: los intervalos de Tukey que excluyen el 0 señalan los pares que difieren.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 2.5
metodo: tukey
```
:::

## Propiedades

- **Exacta para todos los pares** con grupos iguales: la FWER es exactamente $\alpha$ cuando todas las medias son iguales.
- **Más angosta que Bonferroni y Scheffé** para comparaciones por pares.
- **El valor crítico crece con $k$** pero mucho más despacio que el número de pares.
- **Con dos grupos coincide con la prueba $t$,** porque $q_{\alpha;\,2,\,\nu} = \sqrt{2}\,t_{\nu,\,1-\alpha/2}$.

:::figura[Siete grupos y 21 pares: Tukey mantiene la cobertura simultánea cerca del 95 % con un valor crítico de 3.05, que crece mucho menos que el número de pares.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 7
n: 10
diferencia: 0
metodo: tukey
```
:::

## Errores comunes

- **Aplicarla solo si el ANOVA es significativo y luego ignorar la multiplicidad.** Tukey ya controla la FWER por sí misma; no necesita la puerta del ANOVA.
- **Usarla para contrastes que no son pares.** Para combinaciones como "promedio de dos grupos contra un tercero" corresponde Scheffé.
- **Ignorar varianzas muy distintas.** Con heterocedasticidad fuerte se usa una variante como Games-Howell.

:::figura[Las mismas 6 comparaciones con intervalos t sin ajuste: cada uno es más angosto, pero en muchos experimentos alguno falla.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 0
metodo: sin-ajuste
```
:::

## Conexiones

Generaliza la [[prueba-t-de-dos-muestras]] a todos los pares de un [[diseno-completamente-aleatorizado]] y controla la [[tasa-de-error-por-familia]]. Para contrastes arbitrarios se usa el [[metodo-de-scheffe]] y para comparar contra un control, la [[prueba-de-dunnett]].

## Formulario

:::formula[Diferencia honestamente significativa]
$$
\text{HSD} = q_{\alpha;\,k,\,\nu}\,\frac{s}{\sqrt{n}}
$$

- $\text{HSD}$: menor diferencia significativa; $q_{\alpha;\,k,\,\nu}$: cuantil del rango studentizado; $k$: grupos; $\nu$: grados de libertad de $s$; $s$: desviación combinada; $n$: tamaño de cada grupo; $\alpha$: FWER.
:::

:::formula[Rango studentizado]
$$
Q = \frac{\max_i \bar{X}_i - \min_i \bar{X}_i}{S/\sqrt{n}}
$$

- $Q$: rango studentizado; $\bar{X}_i$: medias de los grupos; $S$: desviación combinada; $n$: tamaño de cada grupo.
:::

:::formula[Tukey-Kramer para tamaños distintos]
$$
q_{\alpha;\,k,\,\nu}\,s\sqrt{\frac{1}{2}\Big(\frac{1}{n_i} + \frac{1}{n_j}\Big)}
$$

- $n_i$, $n_j$: tamaños de los dos grupos comparados; $q_{\alpha;\,k,\,\nu}$: cuantil del rango studentizado; $s$: desviación combinada.
:::
