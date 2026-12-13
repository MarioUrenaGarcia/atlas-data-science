---
id: metodo-de-scheffe
titulo: Método de Scheffé
titulo_en: Scheffé's method
alias:
  - prueba de Scheffé
  - intervalos de Scheffé
modulo: 6
submodulo: '6.5'
orden: 12
nivel: intermedio
prerrequisitos:
  - prueba-hsd-de-tukey
etiquetas:
  - inferencia
  - comparaciones múltiples
  - contrastes
  - intervalos simultáneos
resumen: >
  Da intervalos simultáneos para todos los contrastes posibles entre k medias, incluso los elegidos después
  de ver los datos, con el valor crítico raíz de (k - 1) F. Es más ancho que Tukey para pares, pero cubre todo.
formula: '\hat{L} \pm \sqrt{(k - 1)\,F_{k-1,\,\nu;\,1-\alpha}}\;s\sqrt{\sum_{i}\frac{c_i^2}{n_i}}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: simultaneos
    grupos: 4
    n: 10
    diferencia: 0
    metodo: scheffe
referencias:
  - clave: montgomery-doe
  - clave: casella-berger
publicado: true
---

## Intuición

Tras comparar cuatro métodos de enseñanza, a un investigador se le ocurre, mirando los resultados, que los dos métodos con trabajo en equipo juntos superan al método tradicional. Esa comparación no es un par sino un **contraste**: el promedio de dos medias contra una tercera. Y como se eligió después de ver los datos, cualquier corrección que cuente un número fijo de comparaciones se queda corta, porque el investigador pudo haber elegido entre infinitos contrastes.

Scheffé ofrece una garantía para todos los contrastes a la vez. Su valor crítico sale de la prueba $F$ del análisis de varianza: el contraste más significativo posible tiene exactamente el estadístico $(k - 1)F$, así que si ese no supera el umbral, ninguno lo hace. La protección total cuesta intervalos anchos, más que los de Tukey para los pares.

## Definición

:::definicion[Contraste y método de Scheffé]
Un **contraste** es $L = \sum_{i=1}^{k} c_i\mu_i$ con $\sum c_i = 0$. Su estimador es $\hat{L} = \sum c_i\bar{x}_i$, con error estándar $s\sqrt{\sum c_i^2/n_i}$. Los intervalos
$$
\hat{L} \pm \sqrt{(k - 1)\,F_{k-1,\,\nu;\,1-\alpha}}\;s\sqrt{\sum_{i}\frac{c_i^2}{n_i}}
$$
cubren simultáneamente todos los contrastes con probabilidad $1 - \alpha$.
:::

:::teorema[Relación con la prueba F]
El mayor valor posible de $\hat{L}^2/\big(s^2\sum c_i^2/n_i\big)$ sobre todos los contrastes es $(k - 1)F$, donde $F$ es el estadístico del análisis de varianza de un factor. Por eso algún contraste es significativo con Scheffé si y solo si la prueba $F$ rechaza al nivel $\alpha$.
:::

:::nota[Qué significa cada símbolo]
- $\mu_i$: media verdadera del grupo $i$; $c_i$: coeficientes del contraste, que suman cero; $L$: contraste; $\hat{L}$: su estimación.
- $\bar{x}_i$: media muestral; $n_i$: tamaño del grupo $i$; $k$: número de grupos; $s$: desviación combinada con $\nu$ grados de libertad.
- $F_{k-1,\,\nu;\,1-\alpha}$: cuantil de la $F$; $F$: estadístico del ANOVA; $\alpha$: probabilidad de que algún intervalo falle.
:::

## Cómo usar la visualización

Experimentos repetidos con 4 grupos iguales y los 6 intervalos de Scheffé para las diferencias de pares. El valor crítico es $\sqrt{3 F_{3,36;\,0.95}} = 2.93$.

Experimentos sugeridos:

1. Reproducir: la cobertura simultánea de los pares supera el 95 %, porque Scheffé protege muchos más contrastes que los pares.
2. Cambiar a HSD de Tukey: el valor crítico baja a 2.69 y la cobertura de los pares queda cerca del 95 %.
3. Subir los grupos a 7: el valor crítico de Scheffé sube a 3.67, frente a 3.05 de Tukey.

## Ejemplo

Cuatro métodos de enseñanza con 10 grupos escolares cada uno: puntajes medios 70.2 (tradicional), 73.8, 76.1 y 75.4; $s = 6$ con $\nu = 36$. Contraste elegido tras ver los datos: promedio de los métodos 3 y 4 contra el tradicional, $c = (-1, 0, \tfrac12, \tfrac12)$.

1. Estimación: $\hat{L} = (76.1 + 75.4)/2 - 70.2 = 5.55$.
2. Error estándar: $6\sqrt{(1 + 0.25 + 0.25)/10} = 2.32$.
3. Scheffé: $F_{3,36;\,0.95} = 2.866$, valor crítico $\sqrt{3 \times 2.866} = 2.932$; intervalo $5.55 \pm 6.81 = (-1.26,\ 12.36)$, incluye el 0.
4. Con un intervalo $t$ sin ajuste, $5.55 \pm 2.028 \times 2.32 = (0.84,\ 10.26)$, el contraste parecería significativo; pero esa garantía no vale para un contraste elegido a la vista de los datos.

:::figura[Grupos con medias distintas: los intervalos de Scheffé para los pares son más anchos que los de Tukey, pero detectan las diferencias grandes.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 2.5
metodo: scheffe
```
:::

## Propiedades

- **Protege contrastes elegidos después de ver los datos,** porque cubre todos a la vez.
- **Concordancia con el ANOVA:** hay algún contraste significativo si y solo si la prueba $F$ rechaza.
- **Conservador para pares:** si solo interesan las comparaciones por pares, Tukey es más angosto.
- **No depende de cuántos contrastes se examinen:** el valor crítico es el mismo para uno o para mil.

:::figura[Siete grupos: el valor crítico de Scheffé, 3.67, supera al de Tukey, y la cobertura simultánea de los 21 pares queda por encima del 95 %.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 7
n: 10
diferencia: 0
metodo: scheffe
```
:::

## Errores comunes

- **Usarlo para unas pocas comparaciones planeadas.** Con un número pequeño de comparaciones fijadas de antemano, Bonferroni o Tukey dan intervalos más angostos.
- **Creer que un ANOVA significativo garantiza un par significativo.** Garantiza un contraste significativo con Scheffé, que puede no ser un par.
- **Olvidar que los coeficientes deben sumar cero.** Sin esa condición no es un contraste y la garantía no aplica.

:::figura[Las mismas comparaciones con Tukey: valor crítico 2.69 frente a 2.93 de Scheffé, intervalos más angostos y cobertura de los pares cerca del 95 %.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 0
metodo: tukey
semilla: 31
```
:::

## Conexiones

Extiende la [[prueba-hsd-de-tukey]] de los pares a todos los contrastes y se apoya en la distribución $F$ del [[diseno-completamente-aleatorizado]]. Controla la [[tasa-de-error-por-familia]] sobre una familia infinita de comparaciones.

## Formulario

:::formula[Intervalo de Scheffé para un contraste]
$$
\hat{L} \pm \sqrt{(k - 1)\,F_{k-1,\,\nu;\,1-\alpha}}\;s\sqrt{\sum_{i}\frac{c_i^2}{n_i}}
$$

- $\hat{L} = \sum c_i\bar{x}_i$: contraste estimado; $k$: grupos; $F_{k-1,\,\nu;\,1-\alpha}$: cuantil de la $F$; $\nu$: grados de libertad de $s$; $s$: desviación combinada; $c_i$: coeficientes; $n_i$: tamaños; $\alpha$: nivel.
:::

:::formula[Contraste]
$$
L = \sum_{i=1}^{k} c_i\,\mu_i,\qquad \sum_{i=1}^{k} c_i = 0
$$

- $L$: contraste; $c_i$: coeficientes; $\mu_i$: medias verdaderas; $k$: número de grupos.
:::
